import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import noor from './api/noor.ts';

/** Serves `api/noor.ts` at POST /api/noor in `npm run dev` (no hosting yet). */
function noorApi(mode: string): Plugin {
  return {
    name: 'noor-api',
    configureServer(server) {
      // The handler reads these from process.env, as it would on a real server.
      const env = loadEnv(mode, import.meta.dirname, '');
      for (const name of ['OPENROUTER_API_KEY', 'VITE_CLERK_PUBLISHABLE_KEY']) {
        if (env[name]) process.env[name] = env[name];
      }
      server.middlewares.use('/api/noor', async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const response = await noor(
          new Request('http://localhost/api/noor', {
            method: req.method,
            headers: { authorization: req.headers.authorization ?? '' },
            body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
          }),
        );
        res.statusCode = response.status;
        res.setHeader('Content-Type', response.headers.get('Content-Type') ?? 'text/plain');
        res.end(await response.text());
      });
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
