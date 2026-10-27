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
      const key = loadEnv(mode, import.meta.dirname, '').OPENROUTER_API_KEY;
      if (key) process.env.OPENROUTER_API_KEY = key;
      server.middlewares.use('/api/noor', async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const response = await noor(
          new Request('http://localhost/api/noor', {
            method: req.method,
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
