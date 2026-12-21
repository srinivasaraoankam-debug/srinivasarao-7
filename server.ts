import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  extractGooglePhotosUrlsFromHtml,
  isAllowedGooglePhotosHost,
  isGooglePhotosShareUrl,
  normalizeGoogleUserContentUrl,
  toGooglePhotosProxyUrl,
} from './src/utils/googlePhotosParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const linkedInProfileSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Full name of the person.' },
    headline: { type: 'string', description: 'Professional headline or current title.' },
    tagline: { type: 'string', description: 'Short, refined 1-sentence executive summary for the hero section.' },
    location: { type: 'string', description: 'City, State, or Country.' },
    email: { type: 'string', description: 'Email address if present in the PDF, otherwise empty string.' },
    linkedinUrl: { type: 'string', description: 'LinkedIn profile URL if present, otherwise empty string.' },
    about: {
      type: 'array',
      items: { type: 'string' },
      description: 'Two concise paragraphs summarizing the person’s background and focus.',
    },
    experience: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          role: { type: 'string' },
          company: { type: 'string' },
          period: { type: 'string' },
          location: { type: 'string' },
          highlights: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['role', 'company', 'period', 'highlights'],
      },
    },
    projects: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          category: { type: 'string' },
          period: { type: 'string' },
          role: { type: 'string' },
          description: { type: 'string' },
          achievements: {
            type: 'array',
            items: { type: 'string' },
          },
          stack: {
            type: 'array',
            items: { type: 'string' },
          },
          liveUrl: { type: 'string' },
          repoUrl: { type: 'string' },
        },
        required: ['id', 'title', 'category', 'period', 'description', 'achievements', 'stack'],
      },
      description: 'Notable projects found in the PDF, or empty array if none are listed.',
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          institution: { type: 'string' },
          degree: { type: 'string' },
          field: { type: 'string' },
          period: { type: 'string' },
        },
        required: ['institution', 'degree', 'period'],
      },
    },
    certifications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          issuer: { type: 'string' },
          year: { type: 'string' },
        },
        required: ['title', 'issuer'],
      },
    },
    skillCategories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string' },
          items: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['category', 'items'],
      },
      description: 'Skills grouped into 3 clean categories.',
    },
  },
  required: ['name', 'headline', 'tagline', 'location', 'about', 'experience', 'education', 'skillCategories'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/drive-image', async (req, res) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^[a-zA-Z0-9_-]{15,120}$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.' });
      return;
    }

    const candidates = [
      `https://drive.google.com/thumbnail?id=${encodeURIComponent(rawId)}&sz=w2000`,
      `https://drive.google.com/uc?export=view&id=${encodeURIComponent(rawId)}`,
    ];

    for (const targetUrl of candidates) {
      try {
        const upstream = await fetch(targetUrl, {
          redirect: 'follow',
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; PortfolioMediaFetcher/1.0)',
          },
        });
        const contentType = upstream.headers.get('content-type') || '';
        if (upstream.ok && contentType.startsWith('image/')) {
          const buffer = Buffer.from(await upstream.arrayBuffer());
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.send(buffer);
          return;
        }
      } catch {
        // try next Drive endpoint
      }
    }

    res.status(502).json({
      error:
        'Unable to load image from Google Drive. Ensure the file sharing setting is "Anyone with the link can view".',
    });
  });

  app.get('/api/proxy-image', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }

    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      !isAllowedGooglePhotosHost(parsed.hostname)
    ) {
      res.status(403).json({ error: 'Image host is not permitted.' });
      return;
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; PortfolioMediaFetcher/1.0)',
        },
      });
      const contentType = upstream.headers.get('content-type') || '';
      if (!upstream.ok || !contentType.startsWith('image/')) {
        res.status(502).json({ error: 'Unable to fetch shared Google Photos image.' });
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'Failed to proxy shared Google Photos image.' });
    }
  });

  app.post('/api/resolve-shared-photos', async (req, res) => {
    try {
      const { entries } = req.body as {
        entries?: Array<{ url: string; caption?: string; category?: string }>;
      };

      if (!Array.isArray(entries) || entries.length === 0) {
        res.status(400).json({ error: 'Provide at least one shared Google Photos or Drive link.' });
        return;
      }

      const resolved: Array<{
        id: string;
        src: string;
        caption: string;
        alt: string;
        category: string;
        originalUrl: string;
        driveId?: string;
      }> = [];
      const seenSrc = new Set<string>();

      for (const entry of entries.slice(0, 20)) {
        const rawUrl = typeof entry.url === 'string' ? entry.url.trim() : '';
        if (!rawUrl) continue;

        const category = entry.category?.trim() || 'Shared Google Photos';

        // Direct Googleusercontent image URL
        if (/^https:\/\/lh3\.googleusercontent\.com\//i.test(rawUrl)) {
          const normalized = normalizeGoogleUserContentUrl(rawUrl);
          const proxySrc = toGooglePhotosProxyUrl(normalized);
          if (!seenSrc.has(proxySrc)) {
            seenSrc.add(proxySrc);
            const caption = entry.caption?.trim() || `Shared Photo · ${resolved.length + 1}`;
            resolved.push({
              id: `gphoto-${resolved.length + 1}-${Date.now()}`,
              src: proxySrc,
              caption,
              alt: `${caption} photograph`,
              category,
              originalUrl: rawUrl,
            });
          }
          continue;
        }

        // Google Photos share link (photos.app.goo.gl/... or photos.google.com/share/...)
        if (isGooglePhotosShareUrl(rawUrl)) {
          try {
            const upstream = await fetch(rawUrl, {
              redirect: 'follow',
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
                Accept: 'text/html,application/xhtml+xml',
              },
            });
            if (upstream.ok) {
              const html = await upstream.text();
              const extractedUrls = extractGooglePhotosUrlsFromHtml(html, 20);
              extractedUrls.forEach((imgUrl, idx) => {
                const proxySrc = toGooglePhotosProxyUrl(imgUrl);
                if (seenSrc.has(proxySrc)) return;
                seenSrc.add(proxySrc);
                const baseCaption = entry.caption?.trim() || 'Shared Google Photo';
                const caption =
                  extractedUrls.length > 1 && entry.caption?.trim()
                    ? `${baseCaption} (${idx + 1})`
                    : extractedUrls.length > 1
                      ? `Shared Google Photo · ${resolved.length + 1}`
                      : baseCaption;
                resolved.push({
                  id: `gphoto-${resolved.length + 1}-${Date.now()}`,
                  src: proxySrc,
                  caption,
                  alt: `${caption} photograph`,
                  category,
                  originalUrl: rawUrl,
                });
              });
            }
          } catch {
            // Skip unreachable share URL and continue resolving others
          }
        }
      }

      if (resolved.length === 0) {
        res.status(422).json({
          error:
            'No public images were found at those links. Check that the Google Photos link is a valid shared link (photos.app.goo.gl/... or photos.google.com/share/...).',
        });
        return;
      }

      res.json({ photos: resolved });
    } catch (error) {
      console.error('Error resolving shared Google Photos:', error);
      res.status(500).json({ error: 'Unable to resolve shared Google Photos links.' });
    }
  });

  app.post('/api/parse-linkedin-pdf', async (req, res) => {
    try {
      const { pdfBase64 } = req.body as { pdfBase64?: string };
      if (!pdfBase64 || typeof pdfBase64 !== 'string') {
        res.status(400).json({ error: 'Please provide a valid PDF file.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured in Secrets. Add your Gemini API key to parse LinkedIn PDFs.',
        });
        return;
      }

      const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, '').trim();
      if (!cleanBase64 || cleanBase64.length > 18 * 1024 * 1024) {
        res.status(400).json({ error: 'PDF payload is empty or exceeds the 12MB file limit.' });
        return;
      }

      const interaction = await getGeminiClient().interactions.create({
        model: 'gemini-4-hydrogen',
        store: false,
        system_instruction:
          'You are an executive portfolio editor. Extract accurate structured profile data from the attached LinkedIn PDF without inventing unverified facts. Keep prose concise, refined, and editorial.',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: cleanBase64,
          },
          {
            type: 'text',
            text: 'Extract the complete LinkedIn profile (name, headline, concise 1-sentence hero tagline, location, email, LinkedIn URL, 2 concise about paragraphs, work experience with 2-3 crisp impact bullets each, any projects with achievements and stack, education, certifications, and skills grouped into 3 logical categories). Return strict JSON matching the schema.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: linkedInProfileSchema,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'No structured content was returned from the PDF parser.' });
        return;
      }

      const parsed = JSON.parse(rawJson);
      res.json({ profile: parsed });
    } catch (error) {
      console.error('Error parsing LinkedIn PDF:', error);
      const message = error instanceof Error ? error.message : 'Failed to parse LinkedIn PDF.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/contact', (req, res) => {
    const { name, email, message } = req.body as {
      name?: string;
      email?: string;
      message?: string;
    };

    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Name, email, and message are all required.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    res.json({
      ok: true,
      receivedAt: new Date().toISOString(),
    });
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
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '7d' }));
      app.get('*', (req, res) => {
        if (
          req.path.startsWith('/assets/') ||
          req.path.startsWith('/photos/') ||
          req.path.startsWith('/api/')
        ) {
          res.status(404).end();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
