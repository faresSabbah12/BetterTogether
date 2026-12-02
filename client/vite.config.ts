import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import noor from './api/noor.ts';
import noorSpeech from './api/noorSpeech.ts';

/** Serves `api/noor.ts` at POST /api/noor and `api/noorSpeech.ts` at /api/noor/speech in `npm run dev` (no hosting yet). */
function noorApi(mode: string): Plugin {
  return {
    name: 'noor-api',
    configureServer(server) {
      // The handlers read these from process.env, as they would on a real server.
      const env = loadEnv(mode, import.meta.dirname, '');
      for (const name of [
        'OPENROUTER_API_KEY',
        'GOOGLE_TTS_API_KEY',
        'VITE_CLERK_PUBLISHABLE_KEY',
      ]) {
        if (env[name]) process.env[name] = env[name];
      }
      const serve = (route: string, handler: (request: Request) => Promise<Response>) =>
        server.middlewares.use(route, async (req, res) => {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const response = await handler(
            new Request(`http://localhost${route}`, {
              method: req.method,
              headers: { authorization: req.headers.authorization ?? '' },
              body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
            }),
          );
          res.statusCode = response.status;
          res.setHeader('Content-Type', response.headers.get('Content-Type') ?? 'text/plain');
          res.end(Buffer.from(await response.arrayBuffer())); // bytes: the speech reply is audio
        });
      // The longer route first: connect matches by prefix, so /api/noor would swallow it.
      serve('/api/noor/speech', noorSpeech);
      serve('/api/noor', noor);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), noorApi(mode)],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
}));
