# client/ — the Better Together website

React 19 + TypeScript + Vite 8 + Tailwind 4 + shadcn/ui. Arabic-first, right-to-left.

```bash
npm install
npm run dev          # http://localhost:5173
```

That is the whole site. No database, no API key, no backend required.

---

## Commands

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| `npm run dev`             | Dev server with hot reload                                       |
| `npm run build`           | `tsc -b` type check, then production build into `dist/`          |
| `npm run preview`         | Serve the production build locally                               |
| `npm run lint`            | ESLint + Prettier as one gate (`npx eslint . --fix` to auto-fix) |
| `npm run check`           | All three self-checks below                                      |
| `npm run check:assistant` | Noor's safety rules fire; her answers stay grounded              |
| `npm run check:contrast`  | Every colour pair clears WCAG AA, in both themes                 |
| `npm run check:render`    | Every page renders with its real Arabic content                  |

---

## Where things are

| Path                    | What it is                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/locales/ar/*.json` | **All site text.** One file per page. Most edits happen here.                                                                                  |
| `src/pages/`            | One component per route                                                                                                                        |
| `src/components/`       | `layout/`, `common/`, `assistant/` (Noor), `theme/`, `ui/` (generated shadcn)                                                                  |
| `src/i18n/`             | The translation system — `useTranslate('<namespace>')`                                                                                         |
| `src/hooks/`            | `useLocalStorage`, `useTheme`, `usePageMeta`, `useSymptomLog`                                                                                  |
| `src/lib/`              | `site.ts` (routes + project facts), `api.ts`, `assistant*.ts` (Noor), `speech.ts`                                                              |
| `src/index.css`         | Tailwind config, **all** colour tokens, base styles, print rules                                                                               |
| `api/noor.ts`           | Local-development handler for Noor's OpenRouter call; production uses the ASP.NET `/api/noor` endpoint.                                        |
| `api/noorSpeech.ts`     | Local-development handler for Noor's Google voice; production uses the ASP.NET `/api/noor/speech` endpoint.                                    |
| `public/media/`         | Videos and PDFs. See the READMEs in there. Noor is drawn in code, not stored here — `media/noor/` only holds the spec for her future 3D model. |
| `scripts/`              | The three self-checks                                                                                                                          |

---

## Environment

Copy `.env.example` to `.env`. Both variables are optional:

| Variable                                 | Effect when set                               | Effect when unset                            |
| ---------------------------------------- | --------------------------------------------- | -------------------------------------------- |
| `VITE_API_URL`                           | Story submission and the contact form go live | Both render disabled, labelled "قريبًا"      |
| `OPENROUTER_API_KEY` _(in `.env.local`)_ | Noor phrases her answers with a model         | Noor answers with the matching site excerpts |
| `GOOGLE_TTS_API_KEY` _(in `.env.local`)_ | Noor has one fixed voice on every device      | The browser reads her with the device's voice |

> ⚠️ Restart the dev server after changing `.env` — Vite reads it at startup only.
> Never give a secret a `VITE_` prefix; that publishes it in the bundle.

---

## Documentation

Full onboarding documentation is in [`../Docs/`](../Docs/README.md) — architecture, the
content system, the design system, Noor, the backend, deployment and a glossary. Start
there.
