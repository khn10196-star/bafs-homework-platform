import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

/**
 * Cloud Function Proxy for Gemini 2.5 Flash Vision Homework Grading.
 * Keeps GEMINI_API_KEY safely on the server side when deployed to Firebase Hosting.
 */
export const gradeHomework = onRequest(
  {
    region: 'asia-east2', // Hong Kong region for lowest latency
    secrets: [GEMINI_API_KEY],
    cors: true,
    timeoutSeconds: 60,
    memory: '512MiB',
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    try {
      const { prompt, images } = req.body;
      if (!prompt || !Array.isArray(images) || images.length === 0) {
        res.status(400).json({ error: 'Missing prompt or images' });
        return;
      }

      const parts = [{ text: prompt }];
      for (const img of images) {
        parts.push({
          inline_data: {
            mime_type: img.mimeType || 'image/jpeg',
            data: img.base64,
          },
        });
      }

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY.value()}`;
      const apiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!apiRes.ok) {
        const errText = await apiRes.text();
        res.status(apiRes.status).json({ error: 'Gemini API error', detail: errText });
        return;
      }

      const data = await apiRes.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const parsed = JSON.parse(rawText);
      res.status(200).json(parsed);
    } catch (err) {
      console.error('gradeHomework error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Internal server error' });
    }
  }
);
