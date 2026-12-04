/**
 * Noor's voice — server-side, so the Google key never reaches the browser. Same shape
 * as `noor.ts`: a plain `Request -> Response` handler that `vite.config.ts` mounts at
 * `/api/noor/speech` in dev; production is the ASP.NET endpoint of the same name
 * (server/BetterTogether.Api/Program.cs) — change both together.
 *
 * Set `GOOGLE_TTS_API_KEY` in `client/.env.local`. Without it this answers 503 and the
 * browser reads the answer with the device's own voice instead.
 *
 * Signed-in users only (same Clerk check as `noor.ts`): otherwise anyone could spend
 * the free quota. The text is sent to Google to be spoken and is not stored or logged.
 */
import { hasValidSession } from './noor.ts';

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  if (!(await hasValidSession(request)))
    return new Response('Sign in to hear Noor', { status: 401 });

  const key = process.env.GOOGLE_TTS_API_KEY;
  if (!key) return new Response('GOOGLE_TTS_API_KEY is not set', { status: 503 });

  let body: { text?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return new Response('Invalid JSON body', { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : ''; // Google allows 5000 bytes
  if (!text) return new Response('text is required', { status: 400 });

  // Arabic letters anywhere = the Arabic voice; Noor answers in the language of the question.
  const arabic = /[؀-ۿ]/.test(text);
  const response = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
    body: JSON.stringify({
      input: { text },
      // Chirp 3 HD "Aoede" (female) exists in both languages: one voice for Noor everywhere.
      voice: arabic
        ? { languageCode: 'ar-XA', name: 'ar-XA-Chirp3-HD-Aoede' }
        : { languageCode: 'en-US', name: 'en-US-Chirp3-HD-Aoede' },
      audioConfig: { audioEncoding: 'MP3' },
    }),
  });
  if (!response.ok) return new Response('Voice provider request failed', { status: 502 });

  const { audioContent } = (await response.json()) as { audioContent?: string };
  if (!audioContent) return new Response('Voice provider request failed', { status: 502 });
  return new Response(Buffer.from(audioContent, 'base64'), {
    headers: { 'Content-Type': 'audio/mpeg' },
  });
}
